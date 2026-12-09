import { useId, useState } from "react";
import { Button, Form, Input, InputGroup, Label } from "reactstrap";

// One link field with its button. Clears itself once the link has been handled.
const UrlForm = ({ buttonText, onSubmit }) => {
  const id = useId();
  const [url, setUrl] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (await onSubmit(url)) setUrl("");
  };

  return (
    <Form onSubmit={submit}>
      <Label for={id} className="visually-hidden">
        Product link
      </Label>
      <InputGroup>
        <Input
          id={id}
          type="url"
          inputMode="url"
          required
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="enter a product url"
        />
        <Button>{buttonText}</Button>
      </InputGroup>
    </Form>
  );
};

export default UrlForm;
