import { useState } from "react";
import { Button, Form, FormGroup, Input, Label } from "reactstrap";
import { useAppState } from "../state/app-state";
import { hideBrokenImage } from "../utils/format";

const EditItemForm = ({ item, setEdit }) => {
  const [description, setDescription] = useState(item.description ?? "");
  const [title, setTitle] = useState(item.title ?? "");
  const [price, setPrice] = useState(item.price ?? "");
  const { updateItem } = useAppState();

  const submit = async (e) => {
    e.preventDefault();
    if (await updateItem(item._id, { description, title, price })) setEdit(false);
  };

  return (
    <Form className="item-detail" onSubmit={submit}>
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
        <FormGroup>
          <Label for="edit-title">Title</Label>
          <Input id="edit-title" value={title} onChange={(e) => setTitle(e.target.value)} />
        </FormGroup>
        <FormGroup>
          <Label for="edit-price">Price</Label>
          <Input
            id="edit-price"
            type="number"
            min="0"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </FormGroup>
        <FormGroup>
          <Label for="edit-description">Description</Label>
          <Input
            id="edit-description"
            type="textarea"
            rows="4"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </FormGroup>
        <Button className="me-2">Save</Button>
        <Button outline type="button" onClick={() => setEdit(false)}>
          Cancel
        </Button>
      </div>
    </Form>
  );
};

export default EditItemForm;
