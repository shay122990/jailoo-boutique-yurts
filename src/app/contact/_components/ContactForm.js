"use client";

import { useActionState } from "react";
import { sendContactEnquiry } from "../../../_lib/actions";
import SubmitButton from "../../_components/SubmitButton";
import FormField from "../../_components/FormField";
import FormInput from "../../_components/FormInput";
import FormSelect from "../../_components/FormSelect";
import FormTextarea from "../../_components/FormTextarea";
import { formInput } from "../../_styles/formStyles";

export default function ContactForm() {
  const initialState = {
    status: "",
    message: "",
  };

  const [state, formAction] = useActionState(sendContactEnquiry, initialState);

  return (
    <form action={formAction} className="space-y-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <FormField label="Your name *" htmlFor="name">
          <FormInput
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Full name"
            required
            className={formInput}
          />
        </FormField>

        <FormField label="Email address *" htmlFor="email">
          <FormInput
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            className={formInput}
          />
        </FormField>
      </div>

      <FormField label="What are you enquiring about? *" htmlFor="enquiry">
        <FormSelect
          id="enquiry"
          name="enquiry"
          required
          defaultValue=""
          className={formInput}
        >
          <option value="" disabled>
            Select an enquiry
          </option>
          <option value="accommodation">Accommodation</option>
          <option value="experiences">Experiences and activities</option>
          <option value="booking">An existing booking</option>
          <option value="other">Something else</option>
        </FormSelect>
      </FormField>

      <div className="grid gap-6 sm:grid-cols-2">
        <FormField label="Arrival date" htmlFor="arrival">
          <FormInput
            id="arrival"
            name="arrival"
            type="date"
            className={formInput}
          />
        </FormField>

        <FormField label="Number of guests" htmlFor="guests">
          <FormSelect
            id="guests"
            name="guests"
            defaultValue="2"
            className={formInput}
          >
            <option value="1">1 guest</option>
            <option value="2">2 guests</option>
            <option value="3">3 guests</option>
            <option value="4">4 guests</option>
            <option value="5+">5 or more</option>
          </FormSelect>
        </FormField>
      </div>

      <FormField label="Your message *" htmlFor="message">
        <FormTextarea
          id="message"
          name="message"
          rows={5}
          required
          placeholder="Tell us a little about the stay you have in mind..."
          className="resize-y"
        />
      </FormField>

      <SubmitButton pendingLabel="Sending...">Send your enquiry</SubmitButton>

      <p className="text-xs leading-5 text-bg/60">
        Fields marked with * are required.
      </p>

      {state.status === "success" && (
        <p role="status" className="text-lg text-teal">
          {state.message}
        </p>
      )}

      {state.status === "error" && (
        <p role="alert" className="text-lg text-red">
          {state.message}
        </p>
      )}
    </form>
  );
}
