UPDATE Appointment a
INNER JOIN ConsultationFollowUp cf ON cf.appointmentId = a.id
SET a.appointmentType = 'follow_up';
