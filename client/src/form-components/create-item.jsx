import { FormGroup, Input, Label } from "reactstrap";

const CreateItem = ({ setUrl, url }) => (
  <FormGroup>
    <Label for="item-url">URL</Label>
    <Input
      type="url"
      inputMode="url"
      required
      id="item-url"
      onChange={(e) => setUrl(e.target.value)}
      value={url}
      placeholder="enter a url and let quicklist do the rest"
    />
  </FormGroup>
);

export default CreateItem;
