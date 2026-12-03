import { updateGuestProfile } from "../../../_lib/actions";
import FormField from "../../_components/FormField";
import FormInput from "../../_components/FormInput";
import SubmitButton from "../../_components/SubmitButton";
import { editInput, formInput } from "../../_styles/formStyles";

function UpdateProfileForm({ children, guest }) {
  const { fullName, email, nationalID, countryFlag } = guest;

  return (
    <form
      action={updateGuestProfile}
      className="mx-auto flex w-full max-w-2xl flex-col gap-6 rounded-xl border border-pink bg-white p-4 shadow-sm sm:gap-7 sm:p-8 lg:p-10"
    >
      <FormField label="Full name" htmlFor="fullName">
        <FormInput
          id="fullName"
          defaultValue={fullName}
          name="fullName"
          disabled
          placeholder="Your full name"
          className={formInput}
        />
      </FormField>

      <FormField label="Email address" htmlFor="email">
        <FormInput
          id="email"
          defaultValue={email}
          name="email"
          disabled
          placeholder="Your email address"
          className={formInput}
        />
      </FormField>

      <FormField
        label={
          <div className="flex items-center justify-between">
            <span>Where are you from?</span>
            {countryFlag && <span className="text-2xl">{countryFlag}</span>}
          </div>
        }
        htmlFor="nationality"
      >
        {children}
      </FormField>

      <FormField label="National ID number" htmlFor="nationalID">
        <FormInput
          defaultValue={nationalID}
          name="nationalID"
          id="nationalID"
          placeholder="Enter your ID number"
          className={editInput}
        />
      </FormField>

      <div className="flex justify-end border-t border-pink pt-5">
        <SubmitButton pendingLabel="Updating...">Update Profile</SubmitButton>
      </div>
    </form>
  );
}

export default UpdateProfileForm;
