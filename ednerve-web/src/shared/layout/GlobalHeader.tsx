import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Menu,
  Search,
  CircleHelp,
  UserCircle,
  ChevronDown,
  LogOut,
  X,
  Palette,
  Camera,
  KeyRound,
} from "lucide-react";

import { useTheme } from "../../contexts/ThemeProvider";
import ThemeSettingsPanel from "./ThemeSettingsPanel";
import NotificationBell from "../../modules/notifications/components/NotificationBell";

import type { AuthUser } from "../types/auth";
import logo from "../../assets/brand/oolaednerve-logo.svg";
import logoLight from "../../assets/brand/oolaednerve-logo-light.svg";
import { accountService } from "../services/account-service";
import { useAuth } from "../../contexts/AuthContext";

type ActiveMenu = "notifications" | "help" | "profile" | "appearance" | null;

interface GlobalHeaderProps {
  onMenuClick: () => void;
  user: AuthUser;
  onLogout: () => Promise<void>;
}

const GlobalHeader = ({ onMenuClick, user, onLogout }: GlobalHeaderProps) => {
  const [searchValue, setSearchValue] = useState("");
  const [activeMenu, setActiveMenu] = useState<ActiveMenu>(null);
  const { resolvedTheme } = useTheme();
  const { updateUser } = useAuth();
  const [accountPanel, setAccountPanel] = useState<"password" | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accountMessage, setAccountMessage] = useState("");
  const [accountError, setAccountError] = useState("");
  const [accountBusy, setAccountBusy] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const headerActionsRef = useRef<HTMLDivElement>(null);

  const toggleMenu = (menu: Exclude<ActiveMenu, null>) => {
    setActiveMenu((current) => (current === menu ? null : menu));
  };

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        headerActionsRef.current &&
        !headerActionsRef.current.contains(event.target as Node)
      ) {
        setActiveMenu(null);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveMenu(null);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const navigate = useNavigate();

  const roleCodes = user.active_role_assignments?.map((item) => item.role?.code ?? "") ?? [];
  const isExternalPerson = roleCodes.some((code) =>
    ["external_examiner", "visiting_faculty"].includes(code)
  );
  const profileTarget = isExternalPerson
    ? "/external/profile"
    : user.account_type === "institution"
      ? "/institution/profile"
      : "/platform/profile";

  const handlePhotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setAccountError("Choose a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAccountError("Profile photo must be 5 MB or smaller.");
      return;
    }
    setAccountBusy(true);
    setAccountError("");
    setAccountMessage("");
    try {
      const result = await accountService.uploadProfilePhoto(file);
      updateUser({
        profile_photo: result.profile_photo,
        profile_photo_url: result.profile_photo_url,
      });
      setAccountMessage(result.message);
    } catch {
      setAccountError("Unable to upload profile photo.");
    } finally {
      setAccountBusy(false);
    }
  };

  const submitPasswordChange = async () => {
    if (newPassword.length < 12) {
      setAccountError("New password must contain at least 12 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setAccountError("The password confirmation does not match.");
      return;
    }
    setAccountBusy(true);
    setAccountError("");
    setAccountMessage("");
    try {
      const result = await accountService.changePassword({
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      setAccountMessage(result.message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      setAccountError("Unable to change password. Check your current password and try again.");
    } finally {
      setAccountBusy(false);
    }
  };

  const handleLogout = () => {
    setActiveMenu(null);
    void onLogout();
  };

  return (
    <header className="global-header">
      <button
        type="button"
        className="mobile-menu-button"
        onClick={onMenuClick}
        aria-label="Open navigation menu"
      >
        <Menu size={23} />
      </button>

      <div className="header-brand">
        <Link to="/" aria-label="OolaEdNerve home">
          <img
            src={resolvedTheme === "dark" ? logoLight : logo}
            alt="OolaEdNerve"
            className="header-logo"
          />
        </Link>
      </div>

      <div className="header-actions" ref={headerActionsRef}>
        {/* Global Search */}
        <div className="header-search">
          <Search size={18} />

          <input
            type="search"
            placeholder="Search anything..."
            value={searchValue}
            onChange={(event) => setSearchValue(event.target.value)}
            aria-label="Global search"
          />

          {searchValue && (
            <button
              type="button"
              className="header-search-clear"
              onClick={() => setSearchValue("")}
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Notifications */}
        <NotificationBell
          user={user}
          isOpen={activeMenu === "notifications"}
          onToggle={() => toggleMenu("notifications")}
          onClose={() => setActiveMenu(null)}
        />

        {/* Appearance settings: light/dark/system and accent palette */}
        <div className="header-menu-container">
          <button
            type="button"
            className="theme-toggle"
            onClick={() => toggleMenu("appearance")}
            aria-label="Appearance settings"
            aria-expanded={activeMenu === "appearance"}
            title="Appearance settings"
          >
            <Palette size={18} strokeWidth={1.8} />
          </button>
          {activeMenu === "appearance" && (
            <div className="header-dropdown appearance-dropdown">
              <ThemeSettingsPanel />
            </div>
          )}
        </div>

        {/* Help */}
        <div className="header-menu-container">
          <button
            type="button"
            className="header-icon-button"
            onClick={() => toggleMenu("help")}
            aria-label="Help and support"
            aria-expanded={activeMenu === "help"}
          >
            <CircleHelp size={19} />
          </button>

          {activeMenu === "help" && (
            <div className="header-dropdown">
              <strong>Help & Support</strong>
              <p className="dropdown-empty">
                Help resources will be available here.
              </p>
            </div>
          )}
        </div>

        {/* Profile */}
        <div className="header-menu-container">
          <button
            type="button"
            className="header-profile-button"
            onClick={() => toggleMenu("profile")}
            aria-expanded={activeMenu === "profile"}
            aria-label="Open profile menu"
          >
            {user.profile_photo_url ? (
              <img src={user.profile_photo_url} alt="" className="header-profile-photo" />
            ) : (
              <UserCircle size={22} />
            )}
            <span className="profile-label">{user.name}</span>
            <ChevronDown size={15} />
          </button>

          {activeMenu === "profile" && (
            <div className="header-dropdown profile-dropdown">
              <div className="profile-dropdown-heading">
                <strong>{user.name}</strong>
                <span>{user.email}</span>
                <span>
                  {user.account_type === "institution"
                    ? (user.active_role_assignments?.[0]?.role?.name ??
                      "Institution User")
                    : user.account_type === "platform"
                      ? "Platform Administrator"
                      : "External User"}
                </span>
              </div>

              <div className="dropdown-divider" />

              <button
                type="button"
                onClick={() => {
                  setActiveMenu(null);
                  navigate(profileTarget);
                }}
              >
                <UserCircle size={16} /> My Profile
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveMenu(null);
                  setAccountPanel("password");
                  setAccountMessage("");
                  setAccountError("");
                }}
              >
                <KeyRound size={16} /> Change Password
              </button>
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
              >
                <Camera size={16} /> Change Profile Photo
              </button>
              {user.profile_photo_url && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const result = await accountService.removeProfilePhoto();
                      updateUser({
                        profile_photo: null,
                        profile_photo_url: null,
                      });
                      setAccountMessage(result.message);
                    } catch {
                      setAccountError("Unable to remove profile photo.");
                    }
                  }}
                >
                  Remove Profile Photo
                </button>
              )}
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={handlePhotoChange}
              />

              <div className="dropdown-divider" />

              <button type="button" onClick={handleLogout}>
                <LogOut size={16} />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
      {accountPanel === "password" && (
        <div
          className="account-dialog-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setAccountPanel(null);
          }}
        >
          <section
            className="account-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="change-password-title"
          >
            <div className="account-dialog-heading">
              <strong id="change-password-title">Change Password</strong>
              <button
                type="button"
                onClick={() => setAccountPanel(null)}
                aria-label="Close"
              >
                ×
              </button>
            </div>
            <label>
              Current password
              <input
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </label>
            <label>
              New password (minimum 12 characters)
              <input
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </label>
            <label>
              Confirm new password
              <input
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </label>
            {accountError && (
              <p className="account-dialog-error" role="alert">
                {accountError}
              </p>
            )}
            {accountMessage && (
              <p className="account-dialog-success" role="status">
                {accountMessage}
              </p>
            )}
            <button
              type="button"
              className="btn btn-primary"
              disabled={
                accountBusy ||
                !currentPassword ||
                !newPassword ||
                newPassword !== confirmPassword
              }
              onClick={() => void submitPasswordChange()}
            >
              {accountBusy ? "Please wait…" : "Update Password"}
            </button>
          </section>
        </div>
      )}
    </header>
  );
};

export default GlobalHeader;
