import { pages } from "@lib/config";
import { BlockedPage } from "@pages/blocked";
import { LoginPage } from "@pages/login";
import { NotFoundPage } from "@pages/not-found";
import { RegisterPage } from "@pages/register";
import { SignupPage } from "@pages/signup";
import { useAuth } from "@shared/auth/auth-service";
import { ProtectedRoute } from "@shared/auth/protected-route";
import { useDelayedValue } from "@shared/hooks/use-delayed-value";
import { ScrollToTop } from "@shared/scroll-to-top";
import { Spinner } from "@shared/spinner";
import { Toasts } from "@shared/toasts";
import { AppShell } from "@widgets/app-shell";
import { AuthLayout } from "@widgets/auth-layout";
import { Navigate, Outlet, Route, Routes } from "react-router-dom";

const RootLayout = () => {
  const { loading, block } = useAuth();
  const showLoader = useDelayedValue(loading, { minDisplay: 500 });

  return (
    <>
      <Toasts />
      <ScrollToTop />
      {block ? (
        <BlockedPage block={block} />
      ) : showLoader ? (
        <div className="grid min-h-dvh place-items-center">
          <Spinner size={24} />
        </div>
      ) : (
        !loading && <Outlet />
      )}
    </>
  );
};

const App = () => (
  <Routes>
    <Route element={<RootLayout />}>
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route index element={<Navigate to="/dashboard" />} />
          {pages.map((page, index) => (
            <Route key={index} path={page.path} element={page.element}>{page.nested}</Route>
          ))}
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Route>
  </Routes>
);

export default App;
