import React from 'react';
import {
  InvoiceIcon,
  ContractIcon,
  CalendarIcon,
  AutomateIcon,
  InquiryIcon,
  ProjectIcon,
  FormIcon,
  PaymentIcon,
  QuestionIcon,
} from "../../Icons";

export interface FeatureCard {
  icon: React.ComponentType;
  title: string;
}

export const features: FeatureCard[] = [
  { icon: InquiryIcon, title: "Track inquiries" },
  { icon: InvoiceIcon, title: "Send invoices" },
  { icon: CalendarIcon, title: "Book & schedule" },
  { icon: AutomateIcon, title: "Automate workflows" },
  { icon: ContractIcon, title: "Send contracts" },
  { icon: ProjectIcon, title: "Manage projects" },
  { icon: FormIcon, title: "Send forms" },
  { icon: PaymentIcon, title: "Accept online payments" },
  { icon: QuestionIcon, title: "Not sure" },
]; 