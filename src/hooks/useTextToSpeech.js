import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const chunkText = (text, size = 180) => {
	const sentences = text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [text];
	const chunks = [];
	let current = "";
	sentences.forEach((sentence) => {
		if ((current + sentence).length > size && current) {
			chunks.push(current.trim());
			current = "";
		}
		current += `${sentence} `;
	});
	if (current.trim()) chunks.push(current.trim());
	return chunks;
};

export default function useTextToSpeech(text) {
	const supported = typeof window !== "undefined" && "speechSynthesis" in window;
	const [voices, setVoices] = useState([]);
	const [voiceName, setVoiceName] = useState("");
	const [rate, setRate] = useState(1);
	const [status, setStatus] = useState("idle");
	const chunks = useMemo(() => chunkText(text), [text]);
	const indexRef = useRef(0);

	useEffect(() => {
		if (!supported) return undefined;
		const loadVoices = () => {
			const available = window.speechSynthesis.getVoices();
			setVoices(available);
			if (!voiceName && available[0]) setVoiceName(available[0].name);
		};
		loadVoices();
		window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
		return () => {
			window.speechSynthesis.cancel();
			window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
		};
	}, [supported, voiceName]);

	const speakNext = useCallback(() => {
		if (!supported || indexRef.current >= chunks.length) {
			setStatus("idle");
			return;
		}
		const utterance = new SpeechSynthesisUtterance(chunks[indexRef.current]);
		utterance.rate = rate;
		utterance.voice = voices.find((voice) => voice.name === voiceName) || null;
		utterance.onstart = () => setStatus("playing");
		utterance.onpause = () => setStatus("paused");
		utterance.onresume = () => setStatus("playing");
		utterance.onerror = () => setStatus("error");
		utterance.onend = () => {
			indexRef.current += 1;
			speakNext();
		};
		window.speechSynthesis.speak(utterance);
	}, [chunks, rate, supported, voiceName, voices]);

	const play = () => {
		if (!supported) return;
		if (window.speechSynthesis.paused) window.speechSynthesis.resume();
		else if (!window.speechSynthesis.speaking) speakNext();
		else window.speechSynthesis.resume();
	};
	const pause = () => {
		if (supported) {
			window.speechSynthesis.pause();
			setStatus("paused");
		}
	};
	const stop = () => {
		if (supported) {
			window.speechSynthesis.cancel();
			indexRef.current = 0;
			setStatus("idle");
		}
	};

	return {
		supported,
		voices,
		voiceName,
		setVoiceName,
		rate,
		setRate,
		status,
		play,
		pause,
		stop,
	};
}
