// src/components/nav-bar.js
import React from "react";
import MainNav from "./main-nav";
import ModeToggle from "./mode-toggle";
import { Navbar, NavbarToggler, Collapse, Nav, NavbarBrand } from "reactstrap";

function NavBar({ mode, setMode }) {
  // Collapse isOpen State
  const [isOpen, setIsOpen] = React.useState(false);

  return (
    <div className="nav-container mb-3">
      <Navbar color="light" bg="primary" light expand="md">
        <NavbarBrand className="m-2" href="/">
          Quick List
        </NavbarBrand>
        <div className="ms-auto me-2">
          <ModeToggle mode={mode} setMode={setMode} />
        </div>
        <NavbarToggler
          onClick={() => {
            setIsOpen(!isOpen);
          }}
        />
        <Collapse isOpen={isOpen} navbar>
          <Nav className="mr-auto" navbar>
            <MainNav />
          </Nav>
        </Collapse>
      </Navbar>
    </div>
  );
}

export default NavBar;
