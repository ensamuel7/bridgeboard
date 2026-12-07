import { createBrowserRouter, Navigate } from "react-router";
import { AppLayout } from "@/components/layout/AppLayout";
import { AuthLayout } from "@/features/auth/AuthLayout";
import { LoginPage } from "@/features/auth/LoginPage";
import { RegisterPage } from "@/features/auth/RegisterPage";
import { ForgotPasswordPage } from "@/features/auth/ForgotPasswordPage";
import { ResetPasswordPage } from "@/features/auth/ResetPasswordPage";
import { VerifyEmailPage } from "@/features/auth/VerifyEmailPage";
import { BoardsPage } from "@/features/boards/BoardsPage";
import { BoardPage } from "@/features/boards/BoardPage";
import { CalendarPage } from "@/features/calendar/CalendarPage";
import { GoalsPage } from "@/features/goals/GoalsPage";
import { GoalPage } from "@/features/goals/GoalPage";
import { SprintsPage } from "@/features/sprints/SprintsPage";
import { AnalyticsPage } from "@/features/analytics/AnalyticsPage";
import { AuditPage } from "@/features/audit/AuditPage";
import { WeekPage } from "@/features/week/WeekPage";
import { TeamPage } from "@/features/teams/TeamPage";
import { SettingsPage } from "@/features/settings/SettingsPage";
import { PageError, RootError } from "@/components/RouteError";

export const router = createBrowserRouter([
  {
    errorElement: <RootError />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: "/login", element: <LoginPage /> },
          { path: "/register", element: <RegisterPage /> },
          { path: "/forgot-password", element: <ForgotPasswordPage /> },
          { path: "/reset-password", element: <ResetPasswordPage /> },
          { path: "/verify-email", element: <VerifyEmailPage /> },
        ],
      },
      {
        element: <AppLayout />,
        children: [
          {
            errorElement: <PageError />,
            children: [
              { path: "/", element: <Navigate to="/week" replace /> },
              { path: "/week", element: <WeekPage /> },
              { path: "/boards", element: <BoardsPage /> },
              { path: "/boards/:boardId", element: <BoardPage /> },
              { path: "/calendar", element: <CalendarPage /> },
              { path: "/sprints", element: <SprintsPage /> },
              { path: "/goals", element: <GoalsPage /> },
              { path: "/analytics", element: <AnalyticsPage /> },
              { path: "/audit", element: <AuditPage /> },
              { path: "/goals/:goalId", element: <GoalPage /> },
              { path: "/team", element: <Navigate to="/team/members" replace /> },
              { path: "/team/:tab", element: <TeamPage /> },
              { path: "/settings", element: <Navigate to="/settings/profile" replace /> },
              { path: "/settings/:tab", element: <SettingsPage /> },
            ],
          },
        ],
      },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);
