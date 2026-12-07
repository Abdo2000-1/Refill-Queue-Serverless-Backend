/* Stand-in for the file SST generates on `sst dev` / `sst deploy`; SST will overwrite it. */
import "sst";
declare module "sst" {
  export interface Resource {
    Requests: { name: string; type: "sst.aws.Dynamo" };
    RefillQueue: { url: string; type: "sst.aws.Queue" };
  }
}
export {};
