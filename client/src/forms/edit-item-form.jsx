import React, { useState, useContext } from "react";
import { ItemContext } from "../context/Items/ItemContext";
import { Form, Media, Input, Button } from "reactstrap";
import { hideBrokenImage } from "../utils/format";

const EditItemForm = ({ item, setEdit }) => {
  let [description, setDescription] = useState(item?.description ?? "");
  let [title, setTitle] = useState(item?.title ?? "");
  let [price, setPrice] = useState(item?.price ?? "");
  const { updateItem } = useContext(ItemContext);
  return (
    <Form
      onSubmit={(e) => {
        e.preventDefault();
        updateItem(item._id, {
          description: description,
          title: title,
          price: price,
        });
        setEdit(false);
      }}
    >
      <h2>
        <Input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        ></Input>
        <Input
          type="number"
          min="0"
          step="0.01"
          placeholder="Price"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
      </h2>
      <br />
      <div style={{ width: "90%" }}>
        {item?.image && (
          <Media
            style={{ width: "85%" }}
            object
            src={item.image}
            alt={item.title || "Product"}
          />
        )}
      </div>
      <img src={item?.logo} alt="" onError={hideBrokenImage} /> {item?.hostname}
      <Input
        type="textarea"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <Button>Submit</Button>
    </Form>
  );
};

export default EditItemForm;
