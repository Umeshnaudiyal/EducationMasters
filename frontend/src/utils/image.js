/**
 * Global Image URL Resolver for Education Masters
 * Resolves Media documents, file path strings, or blog featured_media to full absolute URLs.
 */
export const getImageUrl = (mediaObj, fallback = '/logo.webp') => {
  if (!mediaObj) return fallback;

  let filePath = '';

  if (typeof mediaObj === 'string') {
    filePath = mediaObj.trim();
  } else if (typeof mediaObj === 'object') {
    if (mediaObj.img_url) {
      const cleanImgUrl = mediaObj.img_url.replace(/^http:\/\/localhost:\d+/, '');
      if (cleanImgUrl.startsWith('http://') || cleanImgUrl.startsWith('https://')) {
        return encodeURI(cleanImgUrl);
      }
      filePath = cleanImgUrl;
    }
    if (!filePath) {
      if (mediaObj.file) {
        filePath = mediaObj.file;
      } else if (mediaObj.url) {
        filePath = mediaObj.url;
      } else if (mediaObj.path && mediaObj.name) {
        const cleanPath = mediaObj.path.endsWith('/') ? mediaObj.path.slice(0, -1) : mediaObj.path;
        filePath = `${cleanPath}/${mediaObj.name}`;
      } else if (mediaObj.path && !mediaObj.path.endsWith('/')) {
        filePath = mediaObj.path;
      }
    }
  }

  if (!filePath) return fallback;

  // Filter out directory paths with no filename, or invalid placeholders
  const cleanStr = filePath.trim().toLowerCase();
  if (
    cleanStr.endsWith('/') ||
    cleanStr.endsWith('\\') ||
    cleanStr === 'placeholder.png' ||
    cleanStr === '/placeholder.png' ||
    cleanStr.endsWith('/placeholder.png') ||
    cleanStr === 'null' ||
    cleanStr === 'undefined' ||
    cleanStr === 'false' ||
    cleanStr === 'none'
  ) {
    return fallback;
  }

  // Helper to append cache buster (?v=2) to bust any stale permanent 301 / 404 browser caches
  const appendCacheBuster = (url) => {
    if (!url || url === '/logo.webp' || url === '/job-search.png' || url.startsWith('data:')) {
      return url;
    }
    const separator = url.includes('?') ? '&' : '?';
    if (url.includes('v=')) return url;
    return `${url}${separator}v=2`;
  };

  // If already absolute URL
  if (filePath.startsWith('http://') || filePath.startsWith('https://')) {
    return encodeURI(appendCacheBuster(filePath));
  }

  // Ensure leading slash
  let normalizedPath = filePath.startsWith('/') ? filePath : `/${filePath}`;

  // Automatically strip legacy /assets prefix if followed by /uploads
  if (normalizedPath.startsWith('/assets/uploads/')) {
    normalizedPath = normalizedPath.replace('/assets/uploads/', '/uploads/');
  }

  // Local newly uploaded multer files or uploads directory
  if (
    normalizedPath.includes('_17') ||
    normalizedPath.includes('_18') ||
    normalizedPath.includes('_19') ||
    normalizedPath.startsWith('/uploads/') ||
    normalizedPath.startsWith('/temp/')
  ) {
    return encodeURI(appendCacheBuster(normalizedPath));
  }

  // Production migrated image repository (https://educationmasters.in/assets/... or similar)
  return encodeURI(appendCacheBuster(`https://educationmasters.in${normalizedPath}`));
};

export default getImageUrl;
