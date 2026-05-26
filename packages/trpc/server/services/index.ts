import UserService from "@repo/services/user";
import FormService from "@repo/services/forms";
import EmailService from "@repo/services/email";

export const userService = new UserService();
export const emailService = new EmailService();
export const formService = new FormService(emailService);
