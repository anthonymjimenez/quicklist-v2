import ItemCard from "../components/item-card";
import React from "react";

const ItemList = ({ items, isEdit = false }) => {
  return (
    <>
      {items?.map((item) => (
        <React.Fragment key={item._id}>
          {isEdit && <input></input>}
          <ItemCard item={item} />
        </React.Fragment>
      ))}
    </>
  );
};

export default ItemList;
