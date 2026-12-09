import { useState } from "react";
import { Button, Form } from "reactstrap";
import CreateItem from "../form-components/create-item";
import { useAppState } from "../state/app-state";

const AddItemFromCategory = ({ category }) => {
  const [url, setUrl] = useState("");
  const { postItem } = useAppState();

  const submit = async (e) => {
    e.preventDefault();
    if (await postItem({ url, categories: [category._id] })) setUrl("");
  };

  return (
    <Form onSubmit={submit}>
      <CreateItem setUrl={setUrl} url={url} />
      <Button>Submit</Button>
    </Form>
  );
};

export default AddItemFromCategory;
