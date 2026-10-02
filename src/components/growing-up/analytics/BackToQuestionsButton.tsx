"use client";

import NextLink from "next/link";
import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import Button from "@mui/material/Button";

/**
 * Split out as its own Client Component because `component={NextLink}` is a
 * function-valued prop — passing it from a Server Component (page.tsx)
 * straight into a Button crosses the RSC boundary and fails to serialize.
 */
export function BackToQuestionsButton() {
  return (
    <Button component={NextLink} href="/growing-up" startIcon={<ArrowBackOutlinedIcon fontSize="small" />} sx={{ mb: 3 }}>
      Back to Questions
    </Button>
  );
}
