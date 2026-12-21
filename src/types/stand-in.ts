/** Who may approve for someone who is away. Both dates are included (YYYY-MM-DD, US Central). */
export type StandIn = {
  userName: string;
  standInName: string;
  startsOn: string;
  endsOn: string;
};

export type StandInFormValues = Omit<StandIn, "userName">;

export type StandInFormProps = {
  initialValues: StandInFormValues;
  /** The people who can stand in: everyone who shares a business with the person away. */
  candidateNames: string[];
  today: string;
  onSubmit: (values: StandInFormValues) => void | Promise<void>;
  onCancel: () => void;
};
