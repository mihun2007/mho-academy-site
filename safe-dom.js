(function () {
  function escapeHTML(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeURL(value) {
    if (!value) return '';

    try {
      const url = new URL(String(value), window.location.origin);
      const allowedProtocols = ['http:', 'https:'];
      if (!allowedProtocols.includes(url.protocol)) return '';
      return url.href;
    } catch (error) {
      return '';
    }
  }

  function clearChildren(node) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function setText(node, value) {
    node.textContent = value ?? '';
    return node;
  }

  window.SafeDOM = {
    clearChildren,
    escapeHTML,
    safeURL,
    setText,
  };
})();
