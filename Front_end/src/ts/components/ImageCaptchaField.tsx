import React from "react";
import type { ImageCaptchaResult } from "../api";

/** 图片验证码字段组件属性 */
type ImageCaptchaFieldProps = {
  value: string;
  disabled?: boolean;
  captcha: ImageCaptchaResult | null;
  loading: boolean;
  onChange: (value: string) => void;
  onRefresh: () => void;
};

/** 图片验证码输入字段 */
export default function ImageCaptchaField({
  value,
  disabled,
  captcha,
  loading,
  onChange,
  onRefresh,
}: ImageCaptchaFieldProps) {
  return (
    <div className="image-captcha-row">
      <input
        aria-label="图形验证码"
        autoComplete="off"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        placeholder="请输入图形验证码"
      />
      <button
        type="button"
        className="image-captcha-btn"
        disabled={disabled || loading}
        onClick={onRefresh}
        aria-label="刷新图形验证码"
        title="刷新图形验证码"
      >
        {captcha ? <img src={captcha.imageBase64} alt="图形验证码" /> : <span>{loading ? "加载中" : "刷新"}</span>}
      </button>
    </div>
  );
}
