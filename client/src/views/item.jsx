import { useState } from "react";
import { useParams } from "react-router";
import { ERROR_SCOPE, useAppState } from "../state/app-state";
import EditItemForm from "../forms/edit-item-form";
import ItemShow from "../components/item-show";
import ItemModal from "../modals/item-modal";
import ItemIcons from "../containers/item-icons";
import DeleteItemModal from "../modals/delete-item-modal";
import ErrorMessage from "../components/error-message";

const Item = () => {
  const { id } = useParams();
  const { ready, items, categories, loading, errorFor } = useAppState();
  const [edit, setEdit] = useState(false);
  const [itemCategoriesModal, setItemCategoriesModal] = useState(false);
  const [deleteItemModal, setDeleteItemModal] = useState(false);
  const item = items.find(({ _id }) => _id === id);
  const itemCategories = categories.filter((category) =>
    item?.categories?.includes(category._id)
  );

  if (!ready) return null;
  if (!item) return <p>This item isn't available.</p>;

  return (
    <div>
      <ErrorMessage message={errorFor(ERROR_SCOPE.ITEM)} />
      {!edit ? (
        <ItemShow
          item={item}
          loading={loading}
          itemCategories={itemCategories}
        />
      ) : (
        <EditItemForm item={item} setEdit={setEdit} />
      )}
      {itemCategoriesModal && (
        <ItemModal
          item={item}
          setModal={setItemCategoriesModal}
          modal={itemCategoriesModal}
        />
      )}
      {deleteItemModal && (
        <DeleteItemModal
          setModal={setDeleteItemModal}
          modal={deleteItemModal}
          itemId={item._id}
        />
      )}

      <ItemIcons
        setEdit={setEdit}
        setDeleteItemModal={setDeleteItemModal}
        setItemModal={setItemCategoriesModal}
        item={item}
      />
    </div>
  );
};

export default Item;
