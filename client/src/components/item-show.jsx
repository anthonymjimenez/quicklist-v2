import React from "react";
import { Media } from "reactstrap";
import Loading from "../components/loading";
import { IoPaperPlaneSharp } from "react-icons/io5";
import ItemCategoriesList from "../containers/item-categories-list";
import { formatAvailability, formatPrice, hideBrokenImage } from "../utils/format";

const ItemShow = ({ item, loading, itemCategories }) => {
  return (
    <div>
      {loading ? (
        <Loading loading={loading} />
      ) : (
        <>
          <h2>
            {item?.title} ({formatPrice(item?.price)})
          </h2>
          <h5>
            Item is currently{" "}
            {formatAvailability(item?.availability)}{" "}
            <a href={item?.url} rel="noopener noreferrer" target="_blank">
              <IoPaperPlaneSharp />
            </a>
          </h5>
        </>
      )}
      <br />
      <div style={{ width: "90%" }}>
        {item?.image && (
          <Media
            style={{ maxWidth: "500px", maxHeight: "500px" }}
            object
            src={item.image}
            alt={item.title || "Product"}
          />
        )}
      </div>
      <img src={item?.logo} alt="" onError={hideBrokenImage} />
      <ItemCategoriesList itemCategories={itemCategories} />{" "}
      <p>{item?.description}</p>
    </div>
  );
};

export default ItemShow;
