"""Automation package — bridges agent actions to n8n workflows."""
from automation.dispatcher import dispatch_action, dispatch_all

__all__ = ["dispatch_action", "dispatch_all"]
