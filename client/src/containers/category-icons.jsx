import { IoPencilSharp, IoTrashSharp } from "react-icons/io5";
import IconButton from "../components/icon-button";

const CategoryIcons = ({ setEdit, setDeleteModal }) => (
  <div className="icon-actions">
    <IconButton label="Rename list" onClick={() => setEdit((edit) => !edit)}>
      <IoPencilSharp />
    </IconButton>
    <IconButton label="Delete list" onClick={() => setDeleteModal(true)}>
      <IoTrashSharp />
    </IconButton>
  </div>
);

export default CategoryIcons;
