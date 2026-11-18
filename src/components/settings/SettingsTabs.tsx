"use client";

import NextLink from "next/link";
import { usePathname } from "next/navigation";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";

const SETTINGS_TABS = [
  { label: "Integrations", href: "/settings/integrations" },
  { label: "Bulk Import/Export", href: "/settings/bulk-import" },
  { label: "Activity Checklist", href: "/settings/activity-checklist" },
];

export function SettingsTabs() {
  const pathname = usePathname();
  const activeHref =
    SETTINGS_TABS.find((tab) => pathname === tab.href || pathname?.startsWith(`${tab.href}/`))?.href ??
    SETTINGS_TABS[0].href;

  return (
    <Tabs value={activeHref} sx={{ borderBottom: 1, borderColor: "divider" }}>
      {SETTINGS_TABS.map((tab) => (
        <Tab key={tab.href} label={tab.label} value={tab.href} component={NextLink} href={tab.href} />
      ))}
    </Tabs>
  );
}
