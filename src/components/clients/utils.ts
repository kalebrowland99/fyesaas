import { format } from 'date-fns';

export const formatDate = (dateString: string | null) => {
  if (!dateString) return 'N/A';
  try {
    return format(new Date(dateString), 'MMM d, yyyy h:mm a');
  } catch (e) {
    return 'Invalid date';
  }
};

export const getLeadName = (submissionData: any) => {
  let name = '';
  if (submissionData.fullName) {
    name = submissionData.fullName;
  } else if (submissionData.name) {
    name = submissionData.name;
  } else if (submissionData.firstName && submissionData.lastName) {
    name = `${submissionData.firstName} ${submissionData.lastName}`;
  } else if (submissionData.firstName) {
    name = submissionData.firstName;
  } else if (submissionData['First Name'] && submissionData['Last Name']) {
    name = `${submissionData['First Name']} ${submissionData['Last Name']}`;
  } else if (submissionData['First Name']) {
    name = submissionData['First Name'];
  } else {
    if (submissionData.email) {
      name = submissionData.email;
    } else if (submissionData.Email) {
      name = submissionData.Email;
    } else {
      name = "Unknown Lead";
    }
  }
  return name;
};

export const getLeadEmail = (submissionData: any) => {
  if (submissionData.email) {
    return submissionData.email;
  } else if (submissionData.Email) {
    return submissionData.Email;
  }
  return null;
};

export const getLeadPhone = (submissionData: any) => {
  if (submissionData.phone) {
    return submissionData.phone;
  } else if (submissionData.Phone) {
    return submissionData.Phone;
  } else if (submissionData.phoneNumber) {
    return submissionData.phoneNumber;
  } else if (submissionData.PhoneNumber) {
    return submissionData.PhoneNumber;
  }
  return null;
}; 