import React, { useEffect, useContext, useState } from "react";
import { Route, Switch } from "react-router-dom";
import { ItemContext } from "./context/Items/ItemContext";
import ErrorMessage from "./components/error-message";
import Footer from "./components/footer";
import GuestBanner from "./components/guest-banner";
import NavBar from "./components/nav-bar";
import { MODES } from "./components/mode-toggle";
import { Home, Create, Category, Categories, Item, MainMode } from "./views";
import "./index.css";

const App = () => {
  const { getCategories, getItems, itemError } = useContext(ItemContext);
  const [mode, setMode] = useState(MODES.GUEST);

  useEffect(() => {
    getItems();
    getCategories();
    //  eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div id="app" className="d-flex flex-column h-100">
      <NavBar mode={mode} setMode={setMode} />
      <div className="container flex-grow-1">
        {mode === MODES.MAIN ? (
          <MainMode />
        ) : (
          <>
            <GuestBanner />
            <ErrorMessage
              message={itemError.id === "LOAD_ERROR" && itemError.message}
            />
            <Switch>
              <Route path="/" exact component={Home} />
              <Route path="/create" component={Create} />
              <Route path="/categories" component={Categories} />
              <Route path="/category/:id" component={Category} />
              <Route path="/item/:id" component={Item} />
            </Switch>
          </>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default App;
