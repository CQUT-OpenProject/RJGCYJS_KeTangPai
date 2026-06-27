import React from "react";
import { Building2, Crown, Languages, LogOut, UserCog } from "lucide-react";
import * as api from "../api";
import { navigateToHash } from "../utils/navigation";

type UserMenuProps = {
  avatarAlt: string;
  avatarSrc: string;
};

export default function UserMenu({ avatarAlt, avatarSrc }: UserMenuProps) {
  const [open, setOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const closeMenu = () => setOpen(false);

  const handleProfile = () => {
    closeMenu();
    navigateToHash("#/main/UserSetting");
  };

  const handleLogout = () => {
    closeMenu();
    api.logout()
      .catch(() => {})
      .finally(() => {
        navigateToHash("#/login");
      });
  };

  return (
    <div className="td-home-user-menu" ref={menuRef}>
      <button
        className={"td-home-avatar td-home-avatar-trigger" + (open ? " open" : "")}
        type="button"
        aria-label="个人中心"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <img src={avatarSrc} alt={avatarAlt} />
      </button>

      {open && (
        <div className="td-home-user-popover" role="tooltip">
          <ul className="td-home-user-dropdown" role="menu">
            <li>
              <button type="button" role="menuitem" onClick={closeMenu}>
                <Crown size={16} />
                <span>开通VIP</span>
              </button>
            </li>
            <li>
              <button type="button" role="menuitem" onClick={closeMenu}>
                <Building2 size={16} />
                <span>机构用户认证</span>
              </button>
            </li>
            <li>
              <button type="button" role="menuitem" onClick={handleProfile}>
                <UserCog size={16} />
                <span>个人设置</span>
              </button>
            </li>
            <li>
              <button type="button" role="menuitem" onClick={closeMenu}>
                <Languages size={16} />
                <span>切换语言</span>
              </button>
            </li>
            <li>
              <button type="button" role="menuitem" onClick={handleLogout}>
                <LogOut size={16} />
                <span>退出登录</span>
              </button>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
