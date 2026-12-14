import { Controller } from "react-hook-form";
import { Editor } from "@tinymce/tinymce-react";
import { useSelector } from "react-redux";
import conf from "../environment_export/config";

export default function RTE({ name, control, label, defaultValue = "" }) {
  const themeMode = useSelector((state) => state.theme.themeMode);
  const isDark = themeMode === "dark";

  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-ink mb-2">
          {label}
        </label>
      )}

      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        <Controller
          name={name || "content"}
          control={control}
          render={({ field: { onChange } }) => (
            <Editor
              key={themeMode}
              apiKey={conf.tinyMCEAPIKey}
              initialValue={defaultValue}
              init={{
                initialValue: defaultValue,
                height: 520,
                menubar: true,
                skin: isDark ? "oxide-dark" : "oxide",
                content_css: isDark ? "dark" : "default",
                plugins: [
                  "image",
                  "advlist",
                  "autolink",
                  "lists",
                  "link",
                  "image",
                  "charmap",
                  "preview",
                  "anchor",
                  "searchreplace",
                  "visualblocks",
                  "code",
                  "fullscreen",
                  "insertdatetime",
                  "media",
                  "table",
                  "code",
                  "help",
                  "wordcount",
                  "anchor",
                ],
                toolbar:
                  "undo redo | blocks | image | bold italic forecolor | alignleft aligncenter alignright alignjustify | bullist numlist outdent indent | removeformat | help",
                content_style: isDark
                  ? "body { font-family: 'Plus Jakarta Sans', Helvetica, Arial, sans-serif; font-size: 15px; line-height: 1.75; background-color: #121418; color: #e4e4e7; padding: 12px; }"
                  : "body { font-family: 'Plus Jakarta Sans', Helvetica, Arial, sans-serif; font-size: 15px; line-height: 1.75; color: #27272a; padding: 12px; }",
              }}
              onEditorChange={onChange}
            />
          )}
        />
      </div>
    </div>
  );
}
