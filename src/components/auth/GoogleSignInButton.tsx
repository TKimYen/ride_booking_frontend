import { useEffect, useRef, useState } from 'react';
import { GOOGLE_CLIENT_ID } from '../../config/env';

/** Phần nhỏ của Google Identity Services mà trang dùng tới. */
interface GoogleIdApi {
  initialize: (options: {
    client_id: string;
    callback: (res: { credential?: string }) => void;
    ux_mode?: 'popup' | 'redirect';
    use_fedcm_for_button?: boolean;
  }) => void;
  renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdApi } };
  }
}

const GSI_SRC = 'https://accounts.google.com/gsi/client';
let gsiPromise: Promise<GoogleIdApi> | null = null;

/** Tải script Google một lần cho cả ứng dụng. */
function loadGsi(): Promise<GoogleIdApi> {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  if (!gsiPromise) {
    gsiPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = GSI_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () => (window.google?.accounts?.id ? resolve(window.google.accounts.id) : reject(new Error('gsi')));
      script.onerror = () => {
        gsiPromise = null;
        script.remove();
        reject(new Error('gsi'));
      };
      document.head.appendChild(script);
    });
  }
  return gsiPromise;
}

interface Props {
  /** Nhận ID token (credential) Google trả về, gửi cho POST /api/auth/google. */
  onCredential: (credential: string) => void;
  text?: 'signin_with' | 'signup_with' | 'continue_with';
  disabled?: boolean;
}

/**
 * Nút "Đăng nhập bằng Google" chính thức của Google. Không có VITE_GOOGLE_CLIENT_ID
 * thì không hiện gì: trang vẫn đăng nhập bằng mật khẩu như cũ.
 */
export function GoogleSignInButton({ onCredential, text = 'signin_with', disabled }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const callback = useRef(onCredential);
  callback.current = onCredential;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let cancelled = false;
    loadGsi()
      .then((gsi) => {
        if (cancelled || !ref.current) return;
        gsi.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (res) => res.credential && callback.current(res.credential),
          ux_mode: 'popup',
          use_fedcm_for_button: true,
        });
        gsi.renderButton(ref.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text,
          locale: 'vi',
          width: Math.min(ref.current.clientWidth || 320, 400),
        });
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [text]);

  if (!GOOGLE_CLIENT_ID) return null;
  return (
    <div>
      <div className="my-4 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" />
        hoặc
        <span className="h-px flex-1 bg-line" />
      </div>
      {failed ? (
        <p className="m-0 text-center text-xs text-muted">Không tải được đăng nhập Google. Kiểm tra mạng rồi tải lại trang.</p>
      ) : (
        <div ref={ref} className={`flex min-h-[44px] justify-center ${disabled ? 'pointer-events-none opacity-60' : ''}`} />
      )}
    </div>
  );
}
