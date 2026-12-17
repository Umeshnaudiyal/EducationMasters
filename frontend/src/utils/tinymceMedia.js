/**
 * Insert a selected MediaLibraryModal item cleanly into the active TinyMCE editor,
 * falling back to HTML string concatenation if no active editor instance is attached.
 */
export function resolveMediaItemUrl(mediaItem) {
  if (!mediaItem) return '';
  if (mediaItem.file) return mediaItem.file;
  if (mediaItem.url) return mediaItem.url;
  if (mediaItem.img_url) return mediaItem.img_url;
  if (mediaItem.path && mediaItem.name) {
    return `${mediaItem.path.replace(/\/$/, '')}/${mediaItem.name}`;
  }
  return mediaItem.path || '';
}

export function insertMediaIntoTinyMce(mediaItem, currentHtml, onChangeHtml) {
  const imgUrl = resolveMediaItemUrl(mediaItem);
  if (!imgUrl) return false;

  const altText = mediaItem.alt || mediaItem.title || mediaItem.name || 'editorial image';
  const imgHtml = `<p><img src="${imgUrl}" alt="${altText}" style="max-width:100%; height:auto; border-radius:6px; margin:12px 0;" /></p>`;

  if (
    typeof window !== 'undefined' &&
    window.tinymce?.activeEditor &&
    !window.tinymce.activeEditor.isDestroyed
  ) {
    window.tinymce.activeEditor.insertContent(imgHtml);
    onChangeHtml(window.tinymce.activeEditor.getContent());
  } else {
    onChangeHtml(currentHtml ? `${currentHtml}${imgHtml}` : imgHtml);
  }
  return true;
}

