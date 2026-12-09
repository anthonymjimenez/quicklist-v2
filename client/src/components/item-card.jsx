import { Card, CardBody, CardTitle } from "reactstrap";
import { IoImageOutline } from "react-icons/io5";
import { Link } from "react-router";
import { formatPrice, hideBrokenImage } from "../utils/format";

const ItemCard = ({ item, isPublic = false }) => (
  <Card className="item-card">
    {item.image ? (
      <img
        className="item-card-image"
        src={item.image}
        alt={item.title || "Product"}
        onError={hideBrokenImage}
      />
    ) : (
      <div className="item-card-image-empty" aria-hidden="true">
        <IoImageOutline />
      </div>
    )}
    <CardBody>
      <CardTitle tag="h3">
        <Link to={isPublic ? "/create" : `/item/${item._id}`}>{item.title}</Link>
      </CardTitle>
      <div className={item.price == null ? "text-muted" : "item-price"}>{formatPrice(item.price)}</div>
      <a
        className="item-source"
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
      >
        {item.hostname || "View product"}
      </a>
    </CardBody>
  </Card>
);

export default ItemCard;
