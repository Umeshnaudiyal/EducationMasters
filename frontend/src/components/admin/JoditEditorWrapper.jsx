"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";

const TinyMCEEditor = dynamic(
  () => import("@tinymce/tinymce-react").then((mod) => mod.Editor),
  { ssr: false },
);

export default function JoditEditorWrapper({
  value,
  onChange,
  onBlur,
  height = 420,
  placeholder = "Start typing...",
  showYearToken = false,
  yearToken = "{{year}}",
  config: configOverrides = {},
  onMediaPick = null,
}) {
  const [editorValue, setEditorValue] = useState(value || "");
  const onMediaPickRef = useRef(onMediaPick);
  const hasMediaPick = Boolean(onMediaPick);

  useEffect(() => {
    onMediaPickRef.current = onMediaPick;
  }, [onMediaPick]);

  // Sync external value changes without causing infinite loops
  useEffect(() => {
    if (value !== undefined && value !== editorValue) {
      setEditorValue(value || "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const { setup: overrideSetup, toolbar: overrideToolbar, ...editorOverrides } = configOverrides || {};
  const serializedOverrides = JSON.stringify(editorOverrides);

  const init = useMemo(() => {
    const parsedOverrides = serializedOverrides ? JSON.parse(serializedOverrides) : {};
    return {
      height,
      menubar: "file edit view insert format tools table help",
      placeholder,
      plugins: [
        "advlist",
        "autolink",
        "lists",
        "link",
        "image",
        "media",
        "table",
        "codesample",
        "searchreplace",
        "visualblocks",
        "code",
        "fullscreen",
        "insertdatetime",
        "preview",
        "anchor",
        "help",
        "wordcount",
      ],
      toolbar_mode: "sliding",
      branding: false,
      promotion: false,
      table_header_type: "section",
      table_default_attributes: { border: "0" },
      table_default_styles: { width: "100%", "border-collapse": "collapse" },
      table_toolbar:
        "tableprops tabledelete | tableinsertrowbefore tableinsertrowafter tabledeleterow | tableinsertcolbefore tableinsertcolafter tabledeletecol",
      content_style: [
        "body { font-family: Inter, Arial, sans-serif; font-size: 15px; line-height: 1.7; color: #334155; padding: 12px; }",
        "h2 { font-size: 22px; font-weight: 800; color: #0f172a; line-height: 1.32; border-left: 4px solid #0b63b6; padding: 2px 0 2px 12px; margin: 24px 0 12px; }",
        "h3 { font-size: 18px; font-weight: 700; color: #0f172a; line-height: 1.38; margin: 18px 0 8px; }",
        "h4 { font-size: 16px; font-weight: 700; color: #1e293b; line-height: 1.42; margin: 14px 0 6px; }",
        "blockquote { border-left: 3px solid #0b63b6; background: #f8fafc; padding: 10px 14px; margin: 14px 0; border-radius: 0 8px 8px 0; color: #334155; }",
        "table { width: 100%; border-collapse: separate; border-spacing: 0; margin: 14px 0; border: 1px solid #cbd5e1; border-radius: 10px; overflow: hidden; font-size: 14px; background: #ffffff; }",
        "table thead th, table thead td, table > tbody > tr:first-child > th, table > tr:first-child > th, table:not(:has(thead)):not(:has(th)) > tbody > tr:first-child > td, table:not(:has(thead)):not(:has(th)) > tr:first-child > td { background-color: #0b63b6; color: #ffffff; font-weight: 700; font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em; text-align: left; padding: 10px 14px; border: none; border-bottom: 1px solid #cbd5e1; border-right: 1px solid rgba(255,255,255,0.22); }",
        "table thead *, table > tbody > tr:first-child > th *, table > tr:first-child > th *, table:not(:has(thead)):not(:has(th)) > tbody > tr:first-child *, table:not(:has(thead)):not(:has(th)) > tr:first-child * { color: #ffffff; margin: 0; }",
        "table tbody tr:not(:first-child) th { background-color: #f8fafc; color: #0f172a; font-weight: 600; font-size: 14px; padding: 10px 14px; text-align: left; border: none; border-bottom: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0; }",
        "table td { padding: 10px 14px; color: #1e293b; border: none; border-bottom: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0; vertical-align: middle; }",
        "table td:last-child, table th:last-child, table thead td:last-child { border-right: none; }",
        "table tbody tr:last-child td, table tr:last-child td { border-bottom: none; }",
        "table tbody tr:nth-child(even) td { background-color: #f8fafc; }",
        "table td p, table th p { margin: 0; padding: 0; }",
      ].join(" "),
      paste_data_images: true,
      setup: (editor) => {
        if (showYearToken) {
          editor.ui.registry.addButton("insertYearToken", {
            text: "Year",
            tooltip: "Insert year token",
            onAction: () => editor.insertContent(yearToken),
          });

          editor.ui.registry.addMenuItem("insertYearToken", {
            text: "Insert year token",
            onAction: () => editor.insertContent(yearToken),
          });
        }

        if (typeof overrideSetup === "function") {
          overrideSetup(editor);
        }
      },
      ...(hasMediaPick
        ? {
            file_picker_types: "image",
            file_picker_callback: (callback, value, meta) => {
              if (meta?.filetype === "image" && typeof onMediaPickRef.current === "function") {
                onMediaPickRef.current(callback, value, meta);
              }
            },
          }
        : {}),
      ...parsedOverrides,
      toolbar:
        `${overrideToolbar || "undo redo | blocks | bold italic underline strikethrough | alignleft aligncenter alignright alignjustify | bullist numlist outdent indent | link image media table | codesample code preview fullscreen"}${showYearToken ? " | insertYearToken" : ""}`,
    };
  }, [height, placeholder, serializedOverrides, overrideSetup, overrideToolbar, showYearToken, yearToken, hasMediaPick]);

  return (
    <TinyMCEEditor
      tinymceScriptSrc="https://cdnjs.cloudflare.com/ajax/libs/tinymce/6.8.3/tinymce.min.js"
      value={editorValue}
      init={init}
      onEditorChange={(newContent) => {
        setEditorValue(newContent);
        if (onChange) {
          onChange(newContent);
        }
      }}
      onBlur={(event, editor) => {
        const content = editor?.getContent?.() ?? editorValue;
        if (onChange) onChange(content);
        if (onBlur) onBlur(content);
      }}
    />
  );
}
