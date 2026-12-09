import ItemCard from "../components/item-card";

const ItemList = ({ items }) => (
  <div className="item-grid">
    {items.map((item) => (
      <ItemCard item={item} key={item._id} />
    ))}
  </div>
);

export default ItemList;
