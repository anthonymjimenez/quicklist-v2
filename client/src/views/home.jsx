import { Media } from "reactstrap";
import ItemCard from "../components/item-card";
import PublicItem from "../forms/public-item";
import { ERROR_SCOPE, useAppState } from "../state/app-state";
import ErrorMessage from "../components/error-message";
import Loading from "../components/loading";

const Home = () => {
  const { publicItem, errorFor, loading } = useAppState();

  return (
    <div className="home-page">
      <Media
        object
        src="https://i.imgur.com/jG1INcW.png"
        alt="Quicklist Icon"
      />
      <h2 className="mb-2">
        Use web scraping technology to fetch and save items using nothing but
        URLS!
      </h2>

      <PublicItem />
      <br />
      {loading && <Loading loading={loading} />}
      <ErrorMessage message={errorFor(ERROR_SCOPE.PREVIEW)} />
      {publicItem && (
        <>
          <h4>
            {" "}
            Like it? Create a list to start saving items like this one.{" "}
          </h4>
          <ItemCard item={publicItem} isPublic={true} />{" "}
        </>
      )}
    </div>
  );
};

export default Home;
