// React
import React, { useEffect, useState } from "react";

// Third Party
import { renderTooltip } from "aa-geuthur-react";
import { Check, Copy } from "lucide-react";
import { Button } from "react-bootstrap";
import { useTranslation } from "react-i18next";

interface CopyButtonProps {
  /** The text that goes to the clipboard, e.g. a character name to search in game. */
  text: string;
  /** Tooltip of the button. */
  label?: string;
}

/** Small button that copies a text to the clipboard and confirms it with a check mark. */
export const CopyButton: React.FC<CopyButtonProps> = ({ text, label }) => {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  const handleCopy = async (event: React.MouseEvent) => {
    // The button sits in clickable rows and names, which must not react
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return renderTooltip(
    copied ? t("Copied") : (label ?? t("Copy name")),
    <Button
      variant="link"
      size="sm"
      className="p-0 lh-1 text-secondary"
      aria-label={label ?? t("Copy name")}
      onClick={handleCopy}
    >
      {copied ? <Check size={14} className="text-success" /> : <Copy size={14} />}
    </Button>,
  );
};

export default CopyButton;
