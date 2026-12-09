import { Link } from "react-router";
import { formatPrice, hideBrokenImage } from "../utils/format";

const CategoryPreview = ({ category }) => (
  <section className="list-preview">
    <Link className="list-preview-title" to={`/category/${category._id}`}>
      {category.title}
    </Link>
    {category.items.length === 0 && (
      <p className="list-preview-empty">Nothing saved here yet.</p>
    )}
    {category.items.map((item) => (
      <div className="list-row" key={item._id}>
        {item.image ? (
          <img className="list-row-image" alt="" src={item.image} onError={hideBrokenImage} />
        ) : (
          <span className="list-row-image" />
        )}
        <Link className="list-row-title" to={`/item/${item._id}`} title={item.title}>
          {item.title}
        </Link>
        <span className="list-row-price">{formatPrice(item.price)}</span>
      </div>
    ))}
  </section>
);

export default CategoryPreview;
