import { useState } from "react";
import { Link } from "react-router";
import MainNav from "./main-nav";
import ModeToggle from "./mode-toggle";
import { Navbar, NavbarToggler, Collapse, Nav, NavbarBrand } from "reactstrap";

function NavBar({ mode, setMode }) {
  // Collapse isOpen State
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="nav-container mb-3">
      <Navbar color="light" bg="primary" light expand="md">
        <NavbarBrand className="m-2" tag={Link} to="/">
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
          <Nav className="me-auto" navbar>
            <MainNav />
          </Nav>
        </Collapse>
      </Navbar>
    </div>
  );
}

export default NavBar;
