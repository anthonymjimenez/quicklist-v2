import { Button, Modal, ModalHeader, ModalBody, ModalFooter } from "reactstrap";
import { useAppState } from "../state/app-state";
import { useNavigate } from "react-router";

const DeleteCategoryModal = ({ setModal, modal, categoryId }) => {
  const toggle = () => setModal(false);
  const { deleteCategory } = useAppState();
  const navigate = useNavigate();

  return (
    <div>
      <Modal isOpen={modal} toggle={toggle}>
        <ModalHeader toggle={toggle}>Delete</ModalHeader>
        <ModalBody>Are you sure you want to delete this Category?</ModalBody>
        <ModalFooter>
          <Button
            color="primary"
            onClick={async () => {
              // Leaving first can cancel the request before it's sent.
              const deleted = await deleteCategory(categoryId);
              if (deleted) {
                navigate("/categories");
              } else {
                toggle();
              }
            }}
          >
            Yes
          </Button>
          <Button color="secondary" onClick={toggle}>
            No
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
};

export default DeleteCategoryModal;
