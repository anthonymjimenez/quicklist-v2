import ItemCard from "../components/item-card";

const ItemList = ({ items }) => {
  return (
    <>
      {items?.map((item) => (
        <ItemCard item={item} key={item._id} />
      ))}
    </>
  );
};

export default ItemList;
