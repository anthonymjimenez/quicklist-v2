import { Spinner } from "reactstrap";

const Loading = ({ loading }) =>
  loading ? (
    <Spinner size="sm" role="status">
      <span className="visually-hidden">Loading...</span>
    </Spinner>
  ) : null;

export default Loading;
