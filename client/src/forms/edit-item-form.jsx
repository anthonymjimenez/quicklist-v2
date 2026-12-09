import { useState } from "react";
import { useAppState } from "../state/app-state";
import { Form, Media, Input, Button } from "reactstrap";
import { hideBrokenImage } from "../utils/format";

const EditItemForm = ({ item, setEdit }) => {
  const [description, setDescription] = useState(item?.description ?? "");
  const [title, setTitle] = useState(item?.title ?? "");
  const [price, setPrice] = useState(item?.price ?? "");
  const { updateItem } = useAppState();
  return (
    <Form
      onSubmit={async (e) => {
        e.preventDefault();
        if (await updateItem(item._id, { description, title, price })) setEdit(false);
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
