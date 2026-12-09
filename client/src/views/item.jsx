import React, { useContext, useState } from "react";
import { useParams } from "react-router-dom";
import { ItemContext } from "../context/Items/ItemContext";
import EditItemForm from "../forms/edit-item-form";
import ItemShow from "../components/item-show";
import ItemModal from "../modals/item-modal";
import ItemIcons from "../containers/item-icons";
import DeleteItemModal from "../modals/delete-item-modal";
import ErrorMessage from "../components/error-message";

const Item = () => {
  let { id } = useParams();
  let { items, categories, loading, itemError } = useContext(ItemContext);
  let [edit, setEdit] = useState(false);
  let [itemCategoriesModal, setItemCategoriesModal] = useState(false);
  let [deleteItemModal, setDeleteItemModal] = useState(false);
  // Derived on every render, so it's correct whichever loads first: items or lists.
  const item = items.find(({ _id }) => _id === id);
  const itemCategories = categories.filter((category) =>
    item?.categories?.includes(category._id)
  );

  if (!item) return <p>This item isn't available.</p>;

  return (
    <div>
      <ErrorMessage
        message={itemError.id === "ITEM_ERROR" && itemError.message}
      />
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
