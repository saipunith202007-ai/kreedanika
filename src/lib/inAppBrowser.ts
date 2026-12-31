const ua = navigator.userAgent || '';

const IN_APP_PATTERNS: RegExp[] = [
  /FBAN|FBAV/i,
  /Instagram/i,
  /Line\//i,
  /Snapchat/i,
  /Twitter|Tweetbot/i,
  /WhatsApp/i,
  /MicroMessenger/i,
  /Telegram/i,
];

export function isInAppBrowser(): boolean {
  if (IN_APP_PATTERNS.some((re) => re.test(ua))) return true;

  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);

  if (isAndroid && /wv|WebView/i.test(ua)) return true;
  if (isIOS && /CriOS/i.test(ua)) return true;
  if (isIOS && /FxiOS/i.test(ua) && !/Safari/i.test(ua)) return true;
  if (isIOS && /GSA/i.test(ua)) return true;

  // Gmail in-app browser: UA contains Gmail but lacks a standalone Safari token,
  // and on iOS Gmail uses a WKWebView that reports as Safari without Chrome/Firefox markers.
  if (/Gmail/i.test(ua)) return true;
  if (isIOS && /Safari/i.test(ua) && !/Version\/\d/i.test(ua) && !/CriOS|FxiOS/i.test(ua)) {
    if (/Mobile/i.test(ua) && !window.matchMedia('(display-mode: standalone)').matches) {
      return true;
    }
  }

  return false;
}

export function openInExternalBrowser(url: string): void {
  if (/Android/i.test(ua)) {
    const intentUrl = `intent://${url.replace(/^https?:\/\//, '')}#Intent;scheme=https;action=android.intent.action.VIEW;end;`;
    window.location.href = intentUrl;
    return;
  }
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
