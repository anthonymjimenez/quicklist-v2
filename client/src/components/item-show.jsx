import { IoOpenOutline } from "react-icons/io5";
import ItemCategoriesList from "../containers/item-categories-list";
import { formatAvailability, formatPrice, hideBrokenImage } from "../utils/format";
import Loading from "./loading";

const ItemShow = ({ item, loading, itemCategories, actions }) => (
  <div className="item-detail">
    <div>
      {item.image && (
        <img
          className="item-detail-image"
          src={item.image}
          alt={item.title || "Product"}
          onError={hideBrokenImage}
        />
      )}
    </div>
    <div>
      <h1>{item.title}</h1>
      <div className="item-detail-price">{formatPrice(item.price)}</div>
      <p className="mb-1">Item is currently {formatAvailability(item.availability)}</p>
      <a href={item.url} rel="noopener noreferrer" target="_blank">
        View on {item.hostname || "the store's site"} <IoOpenOutline />
      </a>
      <ItemCategoriesList itemCategories={itemCategories} />
      {item.description && <p>{item.description}</p>}
      {actions}
      <div className="mt-2">
        <Loading loading={loading} />
      </div>
    </div>
  </div>
);

export default ItemShow;
