"use client";

import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import Paper from "@mui/material/Paper";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import ShoppingBasketOutlinedIcon from "@mui/icons-material/ShoppingBasketOutlined";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useAuth } from "@/lib/auth/auth-context";
import { getDashboardActivities, getDashboardGrowth, getDashboardSummary } from "@/lib/dashboard/dashboard-service";
import type { DashboardSummary } from "@/types/dashboard";
import { StatCard } from "@/components/common/StatCard";
import { PageLoader } from "@/components/common/PageLoader";
import { DashboardChartPanel } from "@/components/dashboard/DashboardChartPanel";

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; summary: DashboardSummary };

const cardSx = { borderRadius: "16px", p: 3 } as const;

export function DashboardView() {
  const { accessToken } = useAuth();
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    if (!accessToken) return;

    let cancelled = false;

    getDashboardSummary()
      .then((summary) => {
        if (!cancelled) setLoadState({ status: "success", summary });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadState({
            status: "error",
            message: error instanceof Error ? error.message : "Unable to load dashboard data.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [accessToken]);

  if (loadState.status === "loading") {
    return <PageLoader />;
  }

  if (loadState.status === "error") {
    return <Alert severity="error">{loadState.message}</Alert>;
  }

  const { summary } = loadState;

  return (
    <Stack spacing={3}>
      <Stack direction="row" sx={{ flexWrap: "wrap", gap: 2 }}>
        <StatCard label="Members" icon={PeopleAltOutlinedIcon} value={summary.totalUsers} />
        <StatCard label="Recipes" icon={MenuBookOutlinedIcon} value={summary.totalRecipes} />
        <StatCard label="Grocery List" icon={ShoppingBasketOutlinedIcon} value={summary.totalGroceryListItems} />
      </Stack>

      <Stack direction={{ xs: "column", lg: "row" }} spacing={3} sx={{ alignItems: "stretch" }}>
        <DashboardChartPanel
          title="Activities"
          seriesLabel="Planning activity"
          emptyMessage="No activity data yet — this will populate once usage data is available."
          fetchChart={getDashboardActivities}
        />

        <DashboardChartPanel
          title="Growth"
          seriesLabel="New signups"
          emptyMessage="No growth data yet — this will populate once historical data is available."
          fetchChart={getDashboardGrowth}
        />
      </Stack>

      <Paper variant="outlined" sx={cardSx}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1 }}>
          Most Selected Recipes
        </Typography>
        {summary.mostSelectedRecipes.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No recipe usage data yet.
          </Typography>
        ) : (
          <Stack spacing={1.5}>
            {summary.mostSelectedRecipes.map((recipe, index) => (
              <Stack
                key={recipe.recipeId}
                direction="row"
                sx={{ alignItems: "center", justifyContent: "space-between", gap: 2 }}
              >
                <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", minWidth: 0 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ width: 20, flexShrink: 0 }}>
                    {index + 1}
                  </Typography>
                  <Typography noWrap>{recipe.name}</Typography>
                </Stack>
                <Typography sx={{ fontWeight: 700, flexShrink: 0 }}>
                  {recipe.selectionCount} selection{recipe.selectionCount === 1 ? "" : "s"}
                </Typography>
              </Stack>
            ))}
          </Stack>
        )}
      </Paper>
    </Stack>
  );
}
