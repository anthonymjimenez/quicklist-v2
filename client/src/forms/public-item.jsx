import { Button, Form } from "reactstrap";
import { ItemContext } from "../context/Items/ItemContext";
import { useState, useContext } from "react";
import CreateItem from "../form-components/create-item";

const PublicItem = () => {
  let [url, setUrl] = useState("");
  const { getPublicItem, clearErrors } = useContext(ItemContext);

  return (
    <Form
      onSubmit={(e) => {
        clearErrors();
        e.preventDefault();
        getPublicItem({ url: url });
      }}
    >
      <CreateItem setUrl={setUrl} url={url} />
      <Button className="m-1">Submit</Button>
    </Form>
  );
};

export default PublicItem;
