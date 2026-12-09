import { useState } from "react";
import { Button, Form } from "reactstrap";
import CreateItem from "../form-components/create-item";
import { useAppState } from "../state/app-state";

const PublicItem = () => {
  const [url, setUrl] = useState("");
  const { getPublicItem } = useAppState();

  const submit = (e) => {
    e.preventDefault();
    getPublicItem({ url });
  };

  return (
    <Form onSubmit={submit}>
      <CreateItem setUrl={setUrl} url={url} />
      <Button className="m-1">Submit</Button>
    </Form>
  );
};

export default PublicItem;
