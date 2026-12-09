import React from "react";
import { Button, Modal, ModalHeader, ModalBody, ModalFooter } from "reactstrap";
import ItemCategoriesModalTabs from "../forms/item-categories-modal-tabs";

const ItemModal = ({ setModal, modal, item }) => {
  const toggle = () => setModal(false);

  return (
    <div>
      <Modal isOpen={modal} toggle={toggle}>
        <ModalHeader toggle={toggle}>Manage lists</ModalHeader>
        <ModalBody>
          <ItemCategoriesModalTabs item={item} onSaved={toggle} />
        </ModalBody>
        <ModalFooter>
          <Button color="secondary" onClick={toggle}>
            Cancel
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
};

export default ItemModal;
