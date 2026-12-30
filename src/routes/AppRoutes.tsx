import { lazy, Suspense, type ComponentType } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "../pages/Login";
import Dashboard from "../pages/Dashboard";
import ProtectedRoute from "../components/ProtectedRoute";
import DashboardLayout from "../layouts/DashboardLayout";

function PageLoadError() {
  return (
    <p role="alert">
      Could not load this page. <button onClick={() => window.location.reload()}>Reload</button>
    </p>
  );
}

function lazyPage(load: () => Promise<{ default: ComponentType }>) {
  return lazy(() => load().catch((error) => {
    console.error("Failed to load page", error);
    return { default: PageLoadError };
  }));
}

const ownerRoutes = [
  { path: "/", Page: Dashboard },
  { path: "/sales", Page: lazyPage(() => import("../pages/Sales")) },
  { path: "/drivers", Page: lazyPage(() => import("../pages/Drivers")) },
  { path: "/stocks", Page: lazyPage(() => import("../pages/Stocks")) },
  { path: "/cash-settlement", Page: lazyPage(() => import("../pages/CashSettlement")) },
  { path: "/expense", Page: lazyPage(() => import("../pages/Expense")) },
  { path: "/customer-issue", Page: lazyPage(() => import("../pages/CustomerIssue")) },
  { path: "/job-assignment", Page: lazyPage(() => import("../pages/JobAssignment")) },
  { path: "/reports", Page: lazyPage(() => import("../pages/Reports")) },
  { path: "/settings", Page: lazyPage(() => import("../pages/Settings")) },
];

const AppRoutes = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/login" element={<Login />} />
      {ownerRoutes.map(({ path, Page }) => (
        <Route
          key={path}
          path={path}
          element={
            <ProtectedRoute>
              <DashboardLayout>
                <Suspense fallback={<p role="status">Loading…</p>}>
                  <Page />
                </Suspense>
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
      ))}
    </Routes>
  </BrowserRouter>
);

export default AppRoutes;
