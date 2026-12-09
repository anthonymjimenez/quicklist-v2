import { useState } from "react";
import { Link } from "react-router";
import { Collapse, Nav, Navbar, NavbarBrand, NavbarToggler } from "reactstrap";
import MainNav from "./main-nav";
import ModeToggle from "./mode-toggle";

const NavBar = ({ mode, setMode }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="site-nav mb-3">
      <Navbar color="light" light expand="md">
        <NavbarBrand tag={Link} to="/">
          Quick List
        </NavbarBrand>
        <div className="ms-auto me-2 order-md-1">
          <ModeToggle mode={mode} setMode={setMode} />
        </div>
        <NavbarToggler aria-label="Toggle navigation" onClick={() => setIsOpen(!isOpen)} />
        <Collapse isOpen={isOpen} navbar>
          <Nav navbar>
            <MainNav />
          </Nav>
        </Collapse>
      </Navbar>
    </div>
  );
};

export default NavBar;
