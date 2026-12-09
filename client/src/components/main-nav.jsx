import { NavLink } from "react-router";

const MainNav = () => (
  <div className="navbar-nav me-auto">
    <NavLink to="/" end className="nav-link">
      Home
    </NavLink>
    <NavLink to="/create" end className="nav-link">
      Create
    </NavLink>
    <NavLink to="/categories" end className="nav-link">
      Lists
    </NavLink>
  </div>
);

export default MainNav;
