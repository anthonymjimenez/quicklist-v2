import React from "react";
import {
  Card,
  CardImg,
  CardText,
  CardBody,
  CardTitle,
  CardSubtitle,
  CardLink,
} from "reactstrap";
import { Link } from "react-router-dom";
import { formatPrice, hideBrokenImage } from "../utils/format";

const ItemCard = ({ item, isPublic = false }) => {
  return (
    <div>
      <Card>
        <div
          style={{
            width: "50%",
            display: "block",
            marginLeft: "auto",
            marginRight: "auto",
          }}
        >
          {item.image && (
            <CardImg
              className="img-fluid"
              top
              src={item.image}
              alt={item.title || "Product"}
            />
          )}
        </div>
        <CardBody>
          <Link
            style={{ textDecoration: "none" }}
            to={{
              pathname: isPublic ? `/create` : `/item/${item?._id}`,
            }}
          >
            <CardTitle tag="h5">
              {item.title} ({formatPrice(item.price)})
            </CardTitle>
            <CardSubtitle tag="h6" className="mb-2 text-muted">
              <img src={item.logo} alt="" onError={hideBrokenImage} /> {item.hostname}
            </CardSubtitle>
          </Link>
          <CardText>{item.description}</CardText>
          <CardLink href={item.url} target="_blank" rel="noopener noreferrer">
            Product Url
          </CardLink>
        </CardBody>
      </Card>
    </div>
  );
};

export default ItemCard;
