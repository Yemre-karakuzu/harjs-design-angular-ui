import { inject } from "@angular/core";
import { HarConfigService } from "../contexts/Config";
import { HarLoadingService } from "../contexts/Loading";
import { HarConfirmService, HarNotificationService } from "../contexts/Notification";
import usePresence from "./usePresence";
import useTranslation from "./useTranslation";
import useValidation from "./useValidation";

// React ve Vue'daki adlarla aynı kısayollar; bileşenin alan tanımlarında ya da kurucusunda çağrılır
const useLayout = () => inject(HarConfigService);
const useLoading = () => inject(HarLoadingService);
const useNotification = () => inject(HarNotificationService);
const useConfirm = () => inject(HarConfirmService);

export { useLayout, useLoading, useNotification, useConfirm, usePresence, useTranslation, useValidation };
