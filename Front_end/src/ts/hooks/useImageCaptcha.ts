import React from "react";
import * as api from "../api";
import { getErrorMessage } from "../utils/authForms";

/** 图片验证码Hook */
export function useImageCaptcha() {
  const [captcha, setCaptcha] = React.useState<api.ImageCaptchaResult | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");

  const refresh = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.getImageCaptcha();
      setCaptcha(res.data);
    } catch (err) {
      setCaptcha(null);
      setError(getErrorMessage(err, "图形验证码加载失败"));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    refresh();
  }, [refresh]);

  return { captcha, loading, error, refresh };
}
