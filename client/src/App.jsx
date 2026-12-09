import { useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router";
import { ERROR_SCOPE, useAppState } from "./state/app-state";
import ErrorMessage from "./components/error-message";
import Footer from "./components/footer";
import GuestBanner from "./components/guest-banner";
import NavBar from "./components/nav-bar";
import { MODES } from "./components/mode-toggle";
import { Home, Create, Category, Categories, Item, MainMode, NotFound } from "./views";
import "./index.css";

const App = () => {
  const { clearErrors, errorFor } = useAppState();
  const { pathname } = useLocation();
  const [mode, setMode] = useState(MODES.GUEST);

  // An error belongs to the page it happened on.
  useEffect(() => clearErrors(), [pathname, clearErrors]);

  return (
    <div id="app" className="d-flex flex-column h-100">
      <NavBar mode={mode} setMode={setMode} />
      <div className="container flex-grow-1">
        {mode === MODES.MAIN ? (
          <MainMode />
        ) : (
          <>
            <GuestBanner />
            <ErrorMessage message={errorFor(ERROR_SCOPE.LOAD)} />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/create" element={<Create />} />
              <Route path="/categories" element={<Categories />} />
              <Route path="/category/:id" element={<Category />} />
              <Route path="/item/:id" element={<Item />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default App;
